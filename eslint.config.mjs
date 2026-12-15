import ts from "typescript-eslint";
export default [
  { ignores: ["**/dist/**", "**/coverage/**", "experimentation/**"] },
  ...ts.configs.recommended.map((config) => ({
    ...config,
    files: ["**/*.ts", "**/*.tsx"],
  })),
];
