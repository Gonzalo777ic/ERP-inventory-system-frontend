import { identityApiBase } from "../apiBases";
import { http } from "../http";
import { httpAuth } from "../httpAuth";
import type { InternalUser } from "./internalUserService";
import type {
  AbcReportDto,
  CsvFileDto,
  CsvFormatDto,
  CsvImportResultDto,
  CsvPreviewDto,
  PriceHistoryEntryDto,
  ProductLabelDto,
} from "../../types/inventory/catalogTools";

const PRICE_HISTORY_PATH = "/catalog/price-history";
const CSV_PATH = "/catalog/csv";
const ABC_PATH = "/catalog/abc";
const LABELS_PATH = "/catalog/browse/labels";

export const CatalogToolsService = {
  async recentPriceChanges(): Promise<PriceHistoryEntryDto[]> {
    return (await http.get<PriceHistoryEntryDto[]>(PRICE_HISTORY_PATH)).data;
  },

  async priceHistory(productId: number): Promise<PriceHistoryEntryDto[]> {
    return (await http.get<PriceHistoryEntryDto[]>(`${PRICE_HISTORY_PATH}/${productId}`)).data;
  },

  async changeListPrice(productId: number, amount: string): Promise<void> {
    await http.put(`${PRICE_HISTORY_PATH}/${productId}`, { amount });
  },

  /** Nombres de usuarios internos indexados por su identificador de Auth0. */
  async actorNames(): Promise<Record<string, string>> {
    const { data } = await httpAuth.get<InternalUser[]>(`${identityApiBase()}/auth/users/internal`);
    const names: Record<string, string> = {};
    for (const user of data) {
      if (!user.auth0Id) continue;
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
      names[user.auth0Id] = fullName || user.username;
    }
    return names;
  },

  async csvFormat(): Promise<CsvFormatDto> {
    return (await http.get<CsvFormatDto>(`${CSV_PATH}/format`)).data;
  },

  async csvTemplate(): Promise<CsvFileDto> {
    return (await http.get<CsvFileDto>(`${CSV_PATH}/template`)).data;
  },

  async csvExport(): Promise<CsvFileDto> {
    return (await http.get<CsvFileDto>(`${CSV_PATH}/export`)).data;
  },

  async csvPreview(content: string): Promise<CsvPreviewDto> {
    return (await http.post<CsvPreviewDto>(`${CSV_PATH}/preview`, { content })).data;
  },

  async csvImport(content: string): Promise<CsvImportResultDto> {
    return (await http.post<CsvImportResultDto>(`${CSV_PATH}/import`, { content })).data;
  },

  async abc(days: number | null): Promise<AbcReportDto> {
    return (await http.get<AbcReportDto>(ABC_PATH, { params: { days: days ?? undefined } })).data;
  },

  async labels(): Promise<ProductLabelDto[]> {
    return (await http.get<ProductLabelDto[]>(LABELS_PATH)).data;
  },
};
