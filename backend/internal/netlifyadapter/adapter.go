package netlifyadapter

import (
	"context"
	"encoding/base64"
	"errors"
	"net"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"

	"github.com/aws/aws-lambda-go/events"
)

const functionPath = "/.netlify/functions/api"

// Adapter translates Netlify's Lambda-compatible API Gateway event into the
// standard HTTP request consumed by the existing Gin router.
type Adapter struct{ next http.Handler }

func New(next http.Handler) *Adapter { return &Adapter{next: next} }

func (a *Adapter) Proxy(ctx context.Context, event events.APIGatewayProxyRequest) (*events.APIGatewayProxyResponse, error) {
	if a == nil || a.next == nil {
		return nil, errors.New("Netlify adapter requires an HTTP handler")
	}
	path := event.Path
	if path == "" {
		path = "/"
	}
	if path == functionPath {
		path = "/api"
	} else if strings.HasPrefix(path, functionPath+"/") {
		path = "/api" + strings.TrimPrefix(path, functionPath)
	}

	query := make(url.Values)
	for key, values := range event.MultiValueQueryStringParameters {
		for _, value := range values {
			query.Add(key, value)
		}
	}
	if len(event.MultiValueQueryStringParameters) == 0 {
		for key, value := range event.QueryStringParameters {
			query.Set(key, value)
		}
	}
	u := &url.URL{Path: path, RawQuery: query.Encode()}
	body := []byte(event.Body)
	if event.IsBase64Encoded && event.Body != "" {
		decoded, err := base64.StdEncoding.DecodeString(event.Body)
		if err != nil {
			return nil, errors.New("invalid base64 request body")
		}
		body = decoded
	}
	req, err := http.NewRequestWithContext(ctx, event.HTTPMethod, u.String(), strings.NewReader(string(body)))
	if err != nil {
		return nil, err
	}
	for key, values := range event.MultiValueHeaders {
		for _, value := range values {
			req.Header.Add(key, value)
		}
	}
	for key, value := range event.Headers {
		if req.Header.Get(key) == "" {
			req.Header.Set(key, value)
		}
	}
	if host := req.Header.Get("Host"); host != "" {
		req.Host = host
		req.Header.Del("Host")
	}
	if ip := event.RequestContext.Identity.SourceIP; ip != "" {
		req.RemoteAddr = net.JoinHostPort(ip, "0")
	}
	if req.Header.Get("X-Forwarded-Proto") == "" {
		req.Header.Set("X-Forwarded-Proto", "https")
	}

	recorder := httptest.NewRecorder()
	a.next.ServeHTTP(recorder, req)
	result := recorder.Result()
	defer result.Body.Close()
	responseBody := recorder.Body.String()
	headers := make(map[string]string)
	multiHeaders := make(map[string][]string)
	for key, values := range result.Header {
		if strings.EqualFold(key, "Set-Cookie") {
			multiHeaders[key] = append([]string(nil), values...)
			continue
		}
		headers[key] = strings.Join(values, ", ")
	}
	response := &events.APIGatewayProxyResponse{StatusCode: result.StatusCode, Headers: headers, Body: responseBody}
	if len(multiHeaders) > 0 {
		response.MultiValueHeaders = multiHeaders
	}
	return response, nil
}
