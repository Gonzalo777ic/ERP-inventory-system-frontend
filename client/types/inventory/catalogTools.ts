import type { CatalogMoneyDto } from "./catalog";

export type PriceChangeSource = "INITIAL" | "MANUAL" | "CSV_IMPORT";

export type PriceHistoryEntryDto = {
  id: number;
  productId: number;
  sku: string | null;
  productName: string | null;
  previousPrice: CatalogMoneyDto | null;
  newPrice: CatalogMoneyDto;
  source: PriceChangeSource;
  changedBy: string;
  changedByName: string;
  changedAt: string;
};

export type CsvAction = "CREATE" | "UPDATE" | "INVALID";

export type CsvFormatDto = {
  columns: { header: string; required: boolean }[];
  maxRows: number;
  maxChars: number;
};

export type CsvFileDto = { fileName: string; content: string };

export type CsvRowDto = {
  line: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  unit: string;
  listPrice: CatalogMoneyDto | null;
  action: CsvAction;
  errors: string[];
};

export type CsvPreviewDto = {
  total: number;
  toCreate: number;
  toUpdate: number;
  invalid: number;
  rows: CsvRowDto[];
};

export type CsvImportResultDto = {
  created: number;
  updated: number;
  skipped: number;
  skippedRows: CsvRowDto[];
};

export type AbcClass = "A" | "B" | "C";

export type AbcRowDto = {
  productId: number;
  sku: string;
  name: string;
  unitsSold: number;
  sales: CatalogMoneyDto;
  salesClass: AbcClass;
  salesSharePercent: number;
  salesCumulativePercent: number;
  onHand: number | null;
  turnover: number | null;
  stockout: boolean;
  turnoverPosition: number | null;
  turnoverClass: AbcClass | null;
  turnoverCumulativePercent: number | null;
};

export type AbcSummaryDto = {
  abcClass: AbcClass;
  salesProducts: number;
  sales: CatalogMoneyDto;
  salesPercent: number;
  turnoverProducts: number;
};

export type AbcReportDto = {
  days: number;
  availableDays: number[];
  from: string;
  to: string;
  aLimit: number;
  bLimit: number;
  totalSales: CatalogMoneyDto;
  classes: AbcSummaryDto[];
  rows: AbcRowDto[];
};

export type ProductLabelDto = {
  key: string;
  productId: number;
  sku: string;
  name: string;
  variantLabel: string | null;
  barcode: string;
  listPrice: CatalogMoneyDto;
};
