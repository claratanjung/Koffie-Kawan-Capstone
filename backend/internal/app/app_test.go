package app

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/koffi-kawan/platform-backend/internal/config"
	"github.com/koffi-kawan/platform-backend/internal/model"
	"github.com/koffi-kawan/platform-backend/internal/repository"
	"github.com/koffi-kawan/platform-backend/internal/service"
	"github.com/koffi-kawan/platform-backend/pkg/security"
)

type bootstrapUserRepo struct {
	repository.UserRepository
	users map[string]model.User
}

func newBootstrapUserRepo() *bootstrapUserRepo {
	return &bootstrapUserRepo{users: make(map[string]model.User)}
}

func (r *bootstrapUserRepo) Create(_ context.Context, user *model.User) error {
	for _, existing := range r.users {
		if strings.EqualFold(existing.Username, user.Username) || strings.EqualFold(existing.Email, user.Email) {
			return repository.ErrDuplicateUser
		}
	}
	r.users[user.ID] = *user
	return nil
}

func (r *bootstrapUserRepo) GetByUsername(_ context.Context, username string) (*model.User, error) {
	for _, user := range r.users {
		if strings.EqualFold(user.Username, username) {
			copy := user
			return &copy, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (r *bootstrapUserRepo) GetByEmail(_ context.Context, email string) (*model.User, error) {
	for _, user := range r.users {
		if strings.EqualFold(user.Email, email) {
			copy := user
			return &copy, nil
		}
	}
	return nil, repository.ErrNotFound
}

func TestProductionRejectsMemoryDatabase(t *testing.T) {
	_, err := New(context.Background(), &config.Config{AppEnv: "production", DBDriver: "memory"})
	if err == nil {
		t.Fatal("expected production memory database configuration to be rejected")
	}
}

func TestBootstrapOwnerCanLoginAndIsIdempotent(t *testing.T) {
	ctx := context.Background()
	users := newBootstrapUserRepo()
	password := "strong-owner-password"
	if err := seedConfiguredOwner(ctx, users, " OwnerOne ", "OwnerOne@Example.test ", password); err != nil {
		t.Fatalf("bootstrap owner: %v", err)
	}
	owner, err := users.GetByUsername(ctx, "ownerone")
	if err != nil {
		t.Fatalf("owner was not created: %v", err)
	}
	if owner.Role != "pemilik" {
		t.Fatalf("expected backend owner role pemilik, got %q", owner.Role)
	}
	if owner.Username != "ownerone" || owner.Email != "ownerone@example.test" {
		t.Fatalf("bootstrap identity was not normalized: username=%q email=%q", owner.Username, owner.Email)
	}
	if owner.PasswordHash == password || !strings.HasPrefix(owner.PasswordHash, "$argon2id$") {
		t.Fatal("bootstrap password must be stored as an Argon2id hash")
	}
	originalHash := owner.PasswordHash

	login := service.NewAuthService(users, security.NewJWTManager("test-jwt-secret-that-is-long-enough", time.Hour, "test"))
	result, err := login.Login(ctx, model.LoginRequest{Username: "OWNERONE", Password: password})
	if err != nil {
		t.Fatalf("bootstrap owner login failed: %v", err)
	}
	if result.User.Role != "pemilik" || result.AccessToken == "" {
		t.Fatalf("login returned unexpected owner: role=%q token-set=%t", result.User.Role, result.AccessToken != "")
	}
	if _, err := login.Login(ctx, model.LoginRequest{Email: "OWNERONE@EXAMPLE.TEST", Password: password}); err != nil {
		t.Fatalf("bootstrap owner login by email should be case-insensitive: %v", err)
	}

	// Re-running bootstrap must not replace an existing owner's credential.
	if err := seedConfiguredOwner(ctx, users, "ownerone", "ownerone@example.test", "a-different-password"); err != nil {
		t.Fatalf("repeat bootstrap should be idempotent: %v", err)
	}
	owner, _ = users.GetByUsername(ctx, "ownerone")
	if len(users.users) != 1 || owner.PasswordHash != originalHash {
		t.Fatal("repeat bootstrap duplicated the owner or changed the existing password hash")
	}
	if _, err := login.Login(ctx, model.LoginRequest{Username: "ownerone", Password: password}); err != nil {
		t.Fatalf("original owner password stopped working after repeat bootstrap: %v", err)
	}
}

func TestBootstrapOwnerDoesNotCreateDuplicateOrChangeOwnerByEmail(t *testing.T) {
	ctx := context.Background()
	users := newBootstrapUserRepo()
	hash, err := security.HashPassword("existing-owner-password")
	if err != nil {
		t.Fatal(err)
	}
	existing := &model.User{ID: "existing-id", Username: "existing-owner", Email: "same@example.test", Role: "pemilik", PasswordHash: hash}
	if err := users.Create(ctx, existing); err != nil {
		t.Fatal(err)
	}

	err = seedConfiguredOwner(ctx, users, "new-owner", "same@example.test", "new-owner-password")
	if err != nil {
		t.Fatalf("existing owner by email should be treated as already provisioned: %v", err)
	}
	if len(users.users) != 1 {
		t.Fatalf("bootstrap created a duplicate account: %d users", len(users.users))
	}
	unchanged, _ := users.GetByUsername(ctx, "existing-owner")
	if unchanged.PasswordHash != hash || unchanged.Role != "pemilik" {
		t.Fatal("bootstrap modified the existing account")
	}
}

func TestBootstrapOwnerRejectsExistingNonOwnerUsername(t *testing.T) {
	ctx := context.Background()
	users := newBootstrapUserRepo()
	existing := &model.User{ID: "cashier-id", Username: "shared-name", Email: "cashier@example.test", Role: "kasir", PasswordHash: "unchanged-hash"}
	if err := users.Create(ctx, existing); err != nil {
		t.Fatal(err)
	}

	err := seedConfiguredOwner(ctx, users, "shared-name", "owner@example.test", "owner-password-long")
	if err == nil || !strings.Contains(err.Error(), "non-owner") {
		t.Fatalf("expected role conflict, got %v", err)
	}
	unchanged, _ := users.GetByUsername(ctx, "shared-name")
	if len(users.users) != 1 || unchanged.Role != "kasir" || unchanged.PasswordHash != "unchanged-hash" {
		t.Fatal("bootstrap modified or duplicated the existing cashier")
	}
}

func TestBootstrapOwnerRequiresConfiguredIdentityAndPassword(t *testing.T) {
	ctx := context.Background()
	users := newBootstrapUserRepo()
	for _, tc := range []struct{ username, email, password string }{
		{"", "owner@example.test", "strong-owner-password"},
		{"owner", "", "strong-owner-password"},
		{"owner", "owner@example.test", "short"},
	} {
		if err := seedConfiguredOwner(ctx, users, tc.username, tc.email, tc.password); err == nil {
			t.Errorf("expected invalid bootstrap identity/password to fail")
		}
	}
	if len(users.users) != 0 {
		t.Fatalf("invalid bootstrap settings created %d accounts", len(users.users))
	}
}
