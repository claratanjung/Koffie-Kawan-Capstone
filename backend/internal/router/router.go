package router

import (
	"log/slog"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/koffi-kawan/platform-backend/internal/config"
	"github.com/koffi-kawan/platform-backend/internal/handler"
	"github.com/koffi-kawan/platform-backend/internal/middleware"
	"github.com/koffi-kawan/platform-backend/pkg/response"
	"github.com/koffi-kawan/platform-backend/pkg/security"
)

// Dependencies bundles handlers and security managers needed to configure routes.
type Dependencies struct {
	Config        *config.Config
	Logger        *slog.Logger
	JWTManager    *security.JWTManager
	HealthHandler *handler.HealthHandler
	AuthHandler   *handler.AuthHandler
	UserHandler   *handler.UserHandler
	AIHandler     *handler.AIHandler
	KoffieHandler *handler.KoffieHandler
}

// New initializes the Gin engine with global middlewares and /api/v1 routes.
func New(deps Dependencies) *gin.Engine {
	if deps.Config.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.New()

	// Global Middlewares
	r.Use(middleware.RequestID())
	r.Use(middleware.Recovery(deps.Logger))
	r.Use(middleware.RequestLogger(deps.Logger))
	r.Use(middleware.CORS(deps.Config.CORSAllowedOrigins))
	r.Use(middleware.RateLimiter(deps.Config.RateLimitRPS, deps.Config.RateLimitBurst))

	r.NoRoute(func(c *gin.Context) {
		response.Error(c, http.StatusNotFound, "Route not found", nil)
	})

	v1 := r.Group("/api/v1")
	{
		// Health Check
		v1.GET("/health", deps.HealthHandler.Check)

		// Public login; account registration is owner-only below.
		auth := v1.Group("/auth")
		{
			auth.POST("/login", deps.AuthHandler.Login)
		}

		// Public menu catalog only. AI order-taking endpoints are disabled by project scope.
		if deps.KoffieHandler != nil {
			v1.GET("/menus", deps.KoffieHandler.ListMenus)
		}

		// Protected Staff Routes
		protected := v1.Group("")
		protected.Use(middleware.Authenticate(deps.JWTManager))
		{
			// Account creation is available only to an authenticated owner.
			protected.POST("/auth/register", middleware.AuthorizeRoles("pemilik"), deps.AuthHandler.Register)

			users := protected.Group("/users")
			users.Use(middleware.AuthorizeRoles("pemilik"))
			{
				users.POST("", deps.UserHandler.Create)
				users.GET("", deps.UserHandler.List)
				users.GET("/:id", deps.UserHandler.GetByID)
				users.PUT("/:id", deps.UserHandler.Update)
				users.DELETE("/:id", deps.UserHandler.Delete)
			}

			if deps.KoffieHandler != nil {
				protected.GET("/bootstrap", deps.KoffieHandler.Bootstrap)
				protected.POST("/reset-demo", middleware.AuthorizeRoles("pemilik"), deps.KoffieHandler.ResetDemo)

				// Menu management (Pemilik)
				menus := protected.Group("/menus")
				menus.Use(middleware.AuthorizeRoles("pemilik"))
				{
					menus.POST("", deps.KoffieHandler.CreateMenu)
					menus.PUT("/:id", deps.KoffieHandler.UpdateMenu)
					menus.PATCH("/:id/toggle", deps.KoffieHandler.ToggleMenu)
				}

				// Ingredient inventory and stock history are owner-only.
				bahan := protected.Group("/bahan")
				{
					bahan.Use(middleware.AuthorizeRoles("pemilik"))
					bahan.GET("", deps.KoffieHandler.ListBahan)
					bahan.POST("", deps.KoffieHandler.CreateBahan)
					bahan.PUT("/:id", deps.KoffieHandler.UpdateBahan)
					bahan.POST("/:id/in", deps.KoffieHandler.StockIn)
					bahan.POST("/:id/out", deps.KoffieHandler.StockOut)
				}
				protected.GET("/stock-logs", middleware.AuthorizeRoles("pemilik"), deps.KoffieHandler.ListStockLogs)

				// Pesanan / Orders
				orders := protected.Group("/orders")
				{
					orders.GET("", deps.KoffieHandler.ListOrders)
					orders.GET("/:id", deps.KoffieHandler.GetOrderByID)
					orders.POST("", deps.KoffieHandler.CreateOrder)
					orders.POST("/:id/pay", deps.KoffieHandler.PayOrder)
					orders.PATCH("/:id/status", deps.KoffieHandler.UpdateOrderStatus)
				}
			}

			if deps.AIHandler != nil {
				ai := protected.Group("/ai")
				ai.Use(middleware.AuthorizeRoles("pemilik"))
				{
					ai.POST("/inference", deps.AIHandler.Inference)
				}
			}
		}
	}

	return r
}
