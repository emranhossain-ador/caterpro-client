import next from "eslint-config-next/core-web-vitals";

const config = [{ ignores: [".next/**", "next-env.d.ts"] }, ...next,
  // Reading localStorage after mount is deliberate: it avoids hydration mismatches.
  { rules: { "react-hooks/set-state-in-effect": "off" } },
];
export default config;
