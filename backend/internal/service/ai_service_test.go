package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/koffi-kawan/platform-backend/internal/model"
)

func TestAIServiceReturnsNotConfiguredWhenURLIsMissing(t *testing.T) {
	svc := NewAIService("", "", time.Second)
	_, err := svc.RunInference(context.Background(), model.AIInferenceRequest{Task: "chat"})
	if !errors.Is(err, ErrAIServiceNotConfigured) {
		t.Fatalf("expected ErrAIServiceNotConfigured, got %v", err)
	}
}
