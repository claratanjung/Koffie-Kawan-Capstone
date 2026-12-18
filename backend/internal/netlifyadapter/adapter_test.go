package netlifyadapter

import (
	"context"
	"encoding/base64"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/aws/aws-lambda-go/events"
)

func TestProxyPreservesMethodsAndMapsRequests(t *testing.T) {
	methods := []string{http.MethodGet, http.MethodHead, http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete, http.MethodOptions}
	for _, method := range methods {
		t.Run(method, func(t *testing.T) {
			adapter := New(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				body, _ := io.ReadAll(r.Body)
				if r.Method != method || r.URL.Path != "/api/v1/orders" || r.URL.Query().Get("state") != "open" {
					t.Errorf("request mapping: method=%s path=%s query=%s", r.Method, r.URL.Path, r.URL.RawQuery)
				}
				if r.Header.Get("X-Test") != "mapped" || string(body) != "payload" || r.RemoteAddr != "203.0.113.10:0" {
					t.Errorf("headers/body/client IP not mapped: header=%q body=%q remote=%q", r.Header.Get("X-Test"), body, r.RemoteAddr)
				}
				w.Header().Add("Set-Cookie", "a=1")
				w.Header().Add("Set-Cookie", "b=2")
				w.WriteHeader(http.StatusAccepted)
				_, _ = w.Write([]byte("ok"))
			}))
			response, err := adapter.Proxy(context.Background(), events.APIGatewayProxyRequest{
				Path: "/.netlify/functions/api/v1/orders", HTTPMethod: method,
				QueryStringParameters: map[string]string{"ignored": "fallback"},
				MultiValueQueryStringParameters: map[string][]string{"state": {"open"}},
				Headers: map[string]string{"X-Test": "mapped"}, Body: base64.StdEncoding.EncodeToString([]byte("payload")), IsBase64Encoded: true,
				RequestContext: events.APIGatewayProxyRequestContext{Identity: events.APIGatewayRequestIdentity{SourceIP: "203.0.113.10"}},
			})
			if err != nil {
				t.Fatal(err)
			}
			if response.StatusCode != http.StatusAccepted || response.Body != "ok" {
				t.Fatalf("unexpected response: %#v", response)
			}
			if got := response.MultiValueHeaders["Set-Cookie"]; len(got) != 2 || !strings.Contains(strings.Join(got, ";"), "b=2") {
				t.Fatalf("Set-Cookie values were not preserved: %#v", response.MultiValueHeaders)
			}
		})
	}
}

func TestProxyAcceptsOriginalAPIPath(t *testing.T) {
	adapter := New(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { _, _ = io.WriteString(w, r.URL.Path) }))
	response, err := adapter.Proxy(context.Background(), events.APIGatewayProxyRequest{Path: "/api/v1/health", HTTPMethod: http.MethodGet})
	if err != nil {
		t.Fatal(err)
	}
	if response.Body != "/api/v1/health" {
		t.Fatalf("unexpected path: %q", response.Body)
	}
}
