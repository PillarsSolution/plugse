import base from "@plugse/config/eslint";
import nextPlugin from "@next/eslint-plugin-next";

export default [
  // Motor do scroll-world, copiado da skill sem alterações (vanilla JS do navegador).
  { ignores: ["public/**"] },
  ...base,
  {
    plugins: { "@next/next": nextPlugin },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
    },
  },
];
