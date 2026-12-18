package middleware

import (
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"
)

// CORS configures Cross-Origin Resource Sharing for allowed frontend origins.
func CORS(allowedOrigins []string) gin.HandlerFunc {
	originSet := make(map[string]bool, len(allowedOrigins))
	allowAll := false
	for _, o := range allowedOrigins {
		trimmed := strings.TrimSpace(o)
		if trimmed == "*" {
			allowAll = true
		}
		if trimmed != "" {
			originSet[trimmed] = true
		}
	}

	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if allowAll {
			c.Header("Access-Control-Allow-Origin", "*")
		} else if origin != "" && isAllowedOrigin(origin, originSet) {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Vary", "Origin")
			c.Header("Access-Control-Allow-Credentials", "true")
		}

		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Origin, Content-Type, Accept, Authorization, X-Request-ID, X-Internal-Service-Key")
		c.Header("Access-Control-Max-Age", "86400")

		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	}
}

func isAllowedOrigin(origin string, allowed map[string]bool) bool {
	if allowed[origin] {
		return true
	}
	parsedOrigin, err := url.Parse(origin)
	if err != nil || parsedOrigin.Scheme == "" || parsedOrigin.Host == "" {
		return false
	}
	for pattern := range allowed {
		parsedPattern, err := url.Parse(pattern)
		if err != nil || parsedPattern.Scheme != parsedOrigin.Scheme || !strings.HasPrefix(parsedPattern.Host, "*.") {
			continue
		}
		suffix := strings.TrimPrefix(parsedPattern.Host, "*")
		host := parsedOrigin.Hostname()
		if strings.HasSuffix(host, suffix) && len(strings.TrimSuffix(host, suffix)) > 0 && !strings.Contains(strings.TrimSuffix(host, suffix), ".") {
			if parsedPattern.Port() == parsedOrigin.Port() {
				return true
			}
		}
	}
	return false
}
