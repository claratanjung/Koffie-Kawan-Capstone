package main

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"regexp"
	"strings"
	"sync"

	"github.com/aws/aws-lambda-go/events"
	"github.com/aws/aws-lambda-go/lambda"
	"github.com/koffi-kawan/platform-backend/internal/app"
	"github.com/koffi-kawan/platform-backend/internal/config"
	"github.com/koffi-kawan/platform-backend/internal/netlifyadapter"
)

var (
	initMu sync.Mutex
	proxy  *netlifyadapter.Adapter
	urlCredentials = regexp.MustCompile(`(?i)(postgres(?:ql)?://)[^@\s]+@`)
	secretAssignment = regexp.MustCompile(`(?i)((?:[a-z0-9_-]*(?:database_url|password|secret|key|token|credential|authorization|cookie|session|username|user)[a-z0-9_-]*)\s*[=:]\s*)[^\s&,;]+`)
)

// Handler is exported for adapter-level tests and invoked by the Lambda runtime.
func Handler(ctx context.Context, event events.APIGatewayProxyRequest) (*events.APIGatewayProxyResponse, error) {
	initMu.Lock()
	if proxy == nil {
		var cfg *config.Config
		cfg, err := config.Load()
		if err != nil {
			slog.Error("Netlify function configuration failed", slog.String("error", safeError(err)))
			initMu.Unlock()
			return unavailableResponse(), nil
		}
		var application *app.Application
		application, err = app.New(ctx, cfg)
		if err != nil {
			slog.Error("Netlify function application initialization failed", slog.String("error", safeError(err)))
			initMu.Unlock()
			return unavailableResponse(), nil
		}
		proxy = netlifyadapter.New(application.Handler)
	}
	currentProxy := proxy
	initMu.Unlock()
	return currentProxy.Proxy(ctx, event)
}

// safeError keeps useful startup diagnostics while redacting secret values
// supplied through environment variables or credential-bearing connection URLs.
func safeError(err error) string {
	if err == nil {
		return "unknown error"
	}
	message := err.Error()
	for _, item := range os.Environ() {
		key, value, ok := strings.Cut(item, "=")
		if ok && value != "" && isSensitiveEnvKey(key) {
			message = strings.ReplaceAll(message, value, "[REDACTED]")
		}
	}
	message = urlCredentials.ReplaceAllString(message, `${1}[REDACTED]@`)
	message = secretAssignment.ReplaceAllString(message, `${1}[REDACTED]`)
	return message
}

func isSensitiveEnvKey(key string) bool {
	key = strings.ToUpper(key)
	for _, marker := range []string{"PASSWORD", "SECRET", "KEY", "TOKEN", "CREDENTIAL", "AUTH", "COOKIE", "SESSION", "USER", "DATABASE_URL"} {
		if strings.Contains(key, marker) {
			return true
		}
	}
	return false
}

func unavailableResponse() *events.APIGatewayProxyResponse {
	return &events.APIGatewayProxyResponse{StatusCode: http.StatusServiceUnavailable, Headers: map[string]string{"Content-Type": "application/json"}, Body: `{"error":"service unavailable"}`}
}

func main() { lambda.Start(Handler) }
