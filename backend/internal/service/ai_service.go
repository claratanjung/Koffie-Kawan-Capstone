package service

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/koffi-kawan/platform-backend/internal/model"
)

var (
	ErrAIServiceUnavailable = errors.New("ai service is temporarily unavailable")
	ErrAIServiceNotConfigured = errors.New("ai service is not configured")
)

// AIService defines communication with the external Python/FastAPI AI Service.
type AIService interface {
	RunInference(ctx context.Context, req model.AIInferenceRequest) (*model.AIInferenceResponse, error)
}

type aiService struct {
	baseURL    string
	apiKey     string
	httpClient *http.Client
}

// NewAIService creates a new AIService client with strict timeouts and service authentication.
func NewAIService(baseURL, apiKey string, timeout time.Duration) AIService {
	if timeout <= 0 {
		timeout = 30 * time.Second
	}
	return &aiService{
		baseURL: strings.TrimRight(baseURL, "/"),
		apiKey:  apiKey,
		httpClient: &http.Client{
			Timeout: timeout,
		},
	}
}

func (s *aiService) RunInference(ctx context.Context, req model.AIInferenceRequest) (*model.AIInferenceResponse, error) {
	if strings.TrimSpace(s.baseURL) == "" {
		return nil, ErrAIServiceNotConfigured
	}

	bodyBytes, err := json.Marshal(req)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal AI request: %w", err)
	}

	httpReq, err := http.NewRequestWithContext(
		ctx,
		http.MethodPost,
		s.baseURL+"/internal/v1/inference",
		bytes.NewReader(bodyBytes),
	)
	if err != nil {
		return nil, fmt.Errorf("%w: invalid AI service URL", ErrAIServiceUnavailable)
	}

	httpReq.Header.Set("Content-Type", "application/json")
	if s.apiKey != "" {
		httpReq.Header.Set("X-Internal-Service-Key", s.apiKey)
	}

	resp, err := s.httpClient.Do(httpReq)
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrAIServiceUnavailable, err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= http.StatusInternalServerError {
		return nil, ErrAIServiceUnavailable
	}

	var aiResp model.AIInferenceResponse
	if err := json.NewDecoder(resp.Body).Decode(&aiResp); err != nil {
		return nil, fmt.Errorf("failed to decode AI service response: %w", err)
	}

	if resp.StatusCode >= http.StatusBadRequest {
		return nil, fmt.Errorf("%w: upstream returned HTTP %d: %s", ErrAIServiceUnavailable, resp.StatusCode, aiResp.Error)
	}

	return &aiResp, nil
}
