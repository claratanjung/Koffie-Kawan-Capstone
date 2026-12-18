package app

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/koffi-kawan/platform-backend/internal/config"
	"github.com/koffi-kawan/platform-backend/internal/handler"
	"github.com/koffi-kawan/platform-backend/internal/migrations"
	"github.com/koffi-kawan/platform-backend/internal/model"
	"github.com/koffi-kawan/platform-backend/internal/repository"
	"github.com/koffi-kawan/platform-backend/internal/router"
	"github.com/koffi-kawan/platform-backend/internal/service"
	"github.com/koffi-kawan/platform-backend/pkg/database"
	"github.com/koffi-kawan/platform-backend/pkg/logger"
	"github.com/koffi-kawan/platform-backend/pkg/security"
)

// Application owns the long-lived dependencies shared by the HTTP server and
// serverless function adapters.
type Application struct {
	Handler http.Handler
	pool    *pgxpool.Pool
}

// New loads no process state itself; callers pass the environment-derived
// config and control the application lifetime. It never starts an HTTP server.
func New(ctx context.Context, cfg *config.Config) (*Application, error) {
	if cfg == nil {
		return nil, errors.New("application config is required")
	}
	if cfg.AppEnv == "production" && cfg.DBDriver == "memory" {
		return nil, errors.New("in-memory database is not allowed in production")
	}

	log := logger.New(cfg.AppEnv)
	log.Info("initializing application",
		slog.String("app", cfg.AppName),
		slog.String("env", cfg.AppEnv),
		slog.String("db_driver", cfg.DBDriver),
	)

	var dbPool *pgxpool.Pool
	if cfg.DBDriver != "memory" {
		pool, err := database.NewPostgresPool(ctx, database.Config{
			URL: cfg.DatabaseURL, MaxConns: cfg.DBMaxConns, MinConns: cfg.DBMinConns,
			MaxConnLifetime: cfg.DBMaxConnLifetime, MaxConnIdleTime: cfg.DBMaxConnIdleTime,
		})
		if err != nil {
			if cfg.DBDriver == "postgres" || cfg.AppEnv == "production" {
				return nil, fmt.Errorf("initialize PostgreSQL: %w", err)
			}
			log.Warn("PostgreSQL unavailable in development; using in-memory repository", slog.Any("error", err))
		} else {
			dbPool = pool
			if err := migrations.Run(ctx, dbPool); err != nil {
				dbPool.Close()
				return nil, fmt.Errorf("run database migrations: %w", err)
			}
			log.Info("PostgreSQL connected; migrations are up to date")
		}
	}

	// Production must never silently start with process-local state. The
	// explicit check also protects callers that construct Config without Load.
	if cfg.AppEnv == "production" && dbPool == nil {
		return nil, errors.New("PostgreSQL is required in production")
	}

	var userRepo repository.UserRepository
	var koffieRepo repository.KoffieRepository
	if dbPool != nil {
		userRepo = repository.NewUserRepository(dbPool)
		koffieRepo = repository.NewPostgresKoffieRepository(dbPool)
		if cfg.AppEnv != "production" {
			if err := seedDevelopmentUsers(ctx, userRepo); err != nil {
				dbPool.Close()
				return nil, fmt.Errorf("seed development users: %w", err)
			}
		}
		if cfg.AppEnv == "production" && cfg.BootstrapOwnerUsername != "" {
			if err := seedConfiguredOwner(ctx, userRepo, cfg.BootstrapOwnerUsername, cfg.BootstrapOwnerEmail, cfg.BootstrapOwnerPassword); err != nil {
				dbPool.Close()
				return nil, fmt.Errorf("provision bootstrap owner: %w", err)
			}
		}
	} else {
		log.Info("using development in-memory repositories with demo seed data")
		userRepo = repository.NewMemoryUserRepository()
		koffieRepo = repository.NewMemoryKoffieRepository()
	}

	jwtManager := security.NewJWTManager(cfg.JWTSecret, cfg.JWTExpiresIn, cfg.AppName)
	authService := service.NewAuthService(userRepo, jwtManager)
	userService := service.NewUserService(userRepo)
	koffieService := service.NewKoffieService(koffieRepo)
	aiService := service.NewAIService(cfg.AIServiceURL, cfg.AIServiceAPIKey, cfg.AIServiceTimeout)

	var pinger handler.DBPinger
	if dbPool != nil {
		pinger = dbPool
	}
	engine := router.New(router.Dependencies{
		Config: cfg, Logger: log, JWTManager: jwtManager,
		HealthHandler: handler.NewHealthHandler(cfg.AppName, cfg.AppEnv, pinger),
		AuthHandler: handler.NewAuthHandler(authService),
		UserHandler: handler.NewUserHandler(userService),
		KoffieHandler: handler.NewKoffieHandler(koffieService),
		AIHandler: handler.NewAIHandler(aiService, koffieService),
	})

	return &Application{Handler: engine, pool: dbPool}, nil
}

// Close releases pooled database connections. Serverless callers should keep
// the Application alive for the warm function process and not call Close per request.
func (a *Application) Close() {
	if a != nil && a.pool != nil {
		a.pool.Close()
	}
}

func seedDevelopmentUsers(ctx context.Context, users repository.UserRepository) error {
	accounts := []struct{ username, name, email, password, role string }{
		{"pemilik", "Pemilik", "pemilik@koffiekawan.id", "pemilik123", "pemilik"},
		{"kasir", "Kasir", "kasir@koffiekawan.id", "kasir123", "kasir"},
	}
	for _, account := range accounts {
		if _, err := users.GetByUsername(ctx, account.username); err == nil {
			continue
		} else if !errors.Is(err, repository.ErrNotFound) {
			return err
		}
		hashed, err := security.HashPassword(account.password)
		if err != nil {
			return err
		}
		now := time.Now().UTC()
		user := &model.User{ID: uuid.NewString(), Username: account.username, Name: account.name, Email: account.email, PasswordHash: hashed, Role: account.role, CreatedAt: now, UpdatedAt: now}
		if err := users.Create(ctx, user); err != nil {
			return err
		}
	}
	return nil
}

func seedConfiguredOwner(ctx context.Context, users repository.UserRepository, username, email, password string) error {
	username = strings.ToLower(strings.TrimSpace(username))
	email = strings.ToLower(strings.TrimSpace(email))
	if username == "" || email == "" {
		return errors.New("BOOTSTRAP_OWNER_USERNAME and BOOTSTRAP_OWNER_EMAIL are required")
	}
	if len(password) < 12 {
		return errors.New("BOOTSTRAP_OWNER_PASSWORD must contain at least 12 characters")
	}
	if existing, err := users.GetByUsername(ctx, username); err == nil {
		if existing.Role != "pemilik" {
			return errors.New("BOOTSTRAP_OWNER_USERNAME is already assigned to a non-owner account")
		}
		return nil
	} else if !errors.Is(err, repository.ErrNotFound) {
		return err
	}
	if existing, err := users.GetByEmail(ctx, email); err == nil {
		if existing.Role != "pemilik" {
			return errors.New("BOOTSTRAP_OWNER_EMAIL is already assigned to a non-owner account")
		}
		// The owner can still authenticate with the configured email. Preserve
		// its current username and password instead of creating or rewriting it.
		return nil
	} else if !errors.Is(err, repository.ErrNotFound) {
		return err
	}
	hashed, err := security.HashPassword(password)
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	if err := users.Create(ctx, &model.User{ID: uuid.NewString(), Username: username, Name: "Pemilik", Email: email, PasswordHash: hashed, Role: "pemilik", CreatedAt: now, UpdatedAt: now}); err != nil {
		// Concurrent Netlify cold starts can both pass the initial lookup. Treat
		// the other instance creating this same owner as a successful bootstrap.
		if existing, lookupErr := users.GetByUsername(ctx, username); lookupErr == nil && existing.Role == "pemilik" {
			return nil
		}
		return err
	}
	return nil
}
