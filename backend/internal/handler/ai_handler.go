package handler

import (
	"context"
	"errors"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/koffi-kawan/platform-backend/internal/model"
	"github.com/koffi-kawan/platform-backend/internal/service"
	"github.com/koffi-kawan/platform-backend/pkg/response"
)

type AIContextProvider interface {
	Bootstrap(context.Context) (*model.BootstrapData, error)
}

type AIHandler struct {
	aiService       service.AIService
	contextProvider AIContextProvider
}

func NewAIHandler(aiService service.AIService, contextProvider AIContextProvider) *AIHandler {
	return &AIHandler{aiService: aiService, contextProvider: contextProvider}
}

// buildAIContext includes all persisted orders. Period selection belongs to the AI analytics layer;
// truncating here would make questions about older history silently inaccurate.
func buildAIContext(data *model.BootstrapData) map[string]interface{} {
	verified := make(map[string]bool, len(data.StockLogs))
	for _, log := range data.StockLogs {
		verified[log.BahanID] = true
	}
	stock := make([]map[string]interface{}, 0, len(data.Bahan))
	for _, bahan := range data.Bahan {
		// Seed balances start at zero and are not a stock opname. Positive balances or a stock log
		// indicate an explicit operational stock event.
		if bahan.Stok <= 0 && !verified[bahan.ID] {
			continue
		}
		stock = append(stock, map[string]interface{}{
			"nama": bahan.Nama, "stok": bahan.Stok, "min": bahan.Min, "satuan": bahan.Satuan,
		})
	}
	orders := make([]model.Order, len(data.Orders))
	copy(orders, data.Orders)
	return map[string]interface{}{
		"role":   "pemilik",
		"now":    time.Now().In(time.FixedZone("WIB", 7*60*60)).Format(time.RFC3339),
		"menus":  data.Menu,
		"stock":  stock,
		"orders": orders,
	}
}

// Inference handles POST /api/v1/ai/inference. Client-supplied role and business data are ignored.
func (h *AIHandler) Inference(c *gin.Context) {
	var req model.AIInferenceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Validation failed", gin.H{"details": err.Error()})
		return
	}
	role, exists := c.Get("user_role")
	if !exists || role != "pemilik" {
		response.Error(c, http.StatusForbidden, "Fitur AI hanya tersedia untuk Pemilik.", nil)
		return
	}
	if req.Task != "chat" {
		response.Error(c, http.StatusBadRequest, "AI Koffie Kawan hanya menerima permintaan analisis dan rekomendasi.", nil)
		return
	}
	if h.contextProvider == nil {
		response.Error(c, http.StatusServiceUnavailable, "Konteks bisnis dari backend tidak tersedia.", nil)
		return
	}
	data, err := h.contextProvider.Bootstrap(c.Request.Context())
	if err != nil || data == nil {
		response.Error(c, http.StatusInternalServerError, "Gagal memuat konteks bisnis dari database.", nil)
		return
	}
	if req.Payload == nil {
		req.Payload = make(map[string]interface{})
	}
	req.Payload["context"] = buildAIContext(data)

	res, err := h.aiService.RunInference(c.Request.Context(), req)
	if err != nil {
		if errors.Is(err, service.ErrAIServiceNotConfigured) {
			response.Error(c, http.StatusServiceUnavailable, "Fitur AI belum dikonfigurasi. Atur AI_SERVICE_URL untuk mengaktifkannya.", nil)
			return
		}
		if errors.Is(err, service.ErrAIServiceUnavailable) {
			response.Error(c, http.StatusBadGateway, "Layanan AI sedang tidak tersedia. Silakan coba lagi nanti.", nil)
			return
		}
		response.Error(c, http.StatusBadGateway, "Gagal memproses permintaan AI.", nil)
		return
	}
	if res != nil && res.Result != nil {
		intent, _ := res.Result["intent"].(string)
		if intent == "pesan_menu" || intent == "extract_order" || res.Result["order_draft"] != nil {
			response.Error(c, http.StatusUnprocessableEntity, "AI hanya digunakan untuk analisis dan rekomendasi, bukan pencatatan pesanan.", nil)
			return
		}
	}
	response.Success(c, http.StatusOK, "AI inference completed", res)
}
