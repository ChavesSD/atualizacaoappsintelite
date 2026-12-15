// O pacote (dependência do @react-three/drei) não declara tipos no package.json; só usamos esta função.
declare module 'troika-three-text' {
  export function configureTextBuilder(config: { useWorker?: boolean; defaultFontURL?: string | null; unicodeFontsURL?: string | null }): void
}
