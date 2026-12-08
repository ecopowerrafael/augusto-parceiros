export declare const PDF_FORM_DEFAULT_PAGE_WIDTH: number
export declare const PDF_FORM_DEFAULT_PAGE_HEIGHT: number
export declare function clampUnit(value: unknown): number
export declare function clampFieldSize(value: unknown): number
export declare function normalizePdfFieldGeometry<T extends Record<string, unknown>>(field?: T): T & { x: number; y: number; width: number; height: number; baseline?: number; verticalOffset?: number }
export declare function movePdfField<T extends Record<string, unknown>>(field: T, deltaX: number, deltaY: number): T & { x: number; y: number; width: number; height: number; baseline?: number; verticalOffset?: number }
export declare function resizePdfField<T extends Record<string, unknown>>(field: T, deltaWidth: number, deltaHeight: number): T & { x: number; y: number; width: number; height: number; baseline?: number; verticalOffset?: number }
