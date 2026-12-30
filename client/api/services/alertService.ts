import { http } from '../http';
import { Alert, AlertStatus, StockAlertCalculated, UpdateAlertStatusPayload } from '../../types/inventory/alerts';

const API_BASE_URL = '/inventory/alerts';


/**
 * Obtiene las alertas de stock calculadas en tiempo real.
 * Compara SUM(stock) vs Product.minStockThreshold.
 */
export const getCalculatedStockAlerts = async (): Promise<StockAlertCalculated[]> => {
    try {
        const response = await http.get<StockAlertCalculated[]>(`${API_BASE_URL}/stock-calculated`);
        return response.data;
    } catch (error) {
        console.error("[Alerts API] Error obteniendo alertas calculadas:", error);
        throw error;
    }
};

/**
 * Obtiene el historial de alertas persistentes.
 * @param status (Opcional) Filtrar por estado: 'ACTIVE', 'RESOLVED', etc.
 */
export const getPersistentAlerts = async (status?: AlertStatus): Promise<Alert[]> => {
    try {
        const params = status ? { status } : {};
        const response = await http.get<Alert[]>(API_BASE_URL, { params });
        return response.data;
    } catch (error) {
        console.error("[Alerts API] Error obteniendo historial de alertas:", error);
        throw error;
    }
};

/**
 * Actualiza el estado de una alerta (ej: de ACTIVE a RESOLVED).
 */
export const updateAlertStatus = async (id: number, status: AlertStatus): Promise<Alert> => {
    const payload: UpdateAlertStatusPayload = { status };
    const response = await http.patch<Alert>(`${API_BASE_URL}/${id}/status`, payload);
    return response.data;
};

/**
 * Da de baja una alerta.
 */
export const deleteAlert = async (id: number): Promise<void> => {
    await http.delete(`${API_BASE_URL}/${id}`);
};

/**
 * Obtiene alertas específicas de un producto.
 */
export const getAlertsByProduct = async (productId: number): Promise<Alert[]> => {
    const response = await http.get<Alert[]>(`${API_BASE_URL}/product/${productId}`);
    return response.data;
};