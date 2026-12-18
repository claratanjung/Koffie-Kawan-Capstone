package main

import (
	"context"
	"net/http"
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
)

// Handler is exported for adapter-level tests and invoked by the Lambda runtime.
func Handler(ctx context.Context, event events.APIGatewayProxyRequest) (*events.APIGatewayProxyResponse, error) {
	initMu.Lock()
	if proxy == nil {
		var cfg *config.Config
		cfg, err := config.Load()
		if err != nil {
			initMu.Unlock()
			return unavailableResponse(), nil
		}
		var application *app.Application
		application, err = app.New(ctx, cfg)
		if err != nil {
			initMu.Unlock()
			return unavailableResponse(), nil
		}
		proxy = netlifyadapter.New(application.Handler)
	}
	currentProxy := proxy
	initMu.Unlock()
	return currentProxy.Proxy(ctx, event)
}

func unavailableResponse() *events.APIGatewayProxyResponse {
	return &events.APIGatewayProxyResponse{StatusCode: http.StatusServiceUnavailable, Headers: map[string]string{"Content-Type": "application/json"}, Body: `{"error":"service unavailable"}`}
}

func main() { lambda.Start(Handler) }
