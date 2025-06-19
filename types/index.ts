export * from './game';
export * from './quiz';
export * from './room';
export * from './socket';

// Types utilitaires
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type AsyncReturnType<T extends (...args: any) => Promise<any>> = T extends (...args: any) => Promise<infer R> ? R : any; 