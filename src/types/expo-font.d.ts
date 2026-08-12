declare module 'expo-font' {
  export function useFonts(
    fonts: Record<string, string>,
    customFonts?: Record<string, any>
  ): [boolean];
  export function loadAsync(
    fonts: Record<string, string>,
    customFonts?: Record<string, any>
  ): Promise<void>;
}
