import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Reprodução 1:1 do protótipo: as imagens são servidas como estão (tamanhos fixos, sem otimização
      // do next/image, que trocaria o markup e o carregamento).
      "@next/next/no-img-element": "off",
    },
  },
  { ignores: ["node_modules/**", ".next/**", "out/**", "build/**", "landing-page-natal/**", "next-env.d.ts"] },
];

export default eslintConfig;
