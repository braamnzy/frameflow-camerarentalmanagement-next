import type { Config } from "tailwindcss";

export default {
	content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
	theme: {
		extend: {
			colors: {
				brand: {
					900: "#0F3D4C",
					800: "#134E5E",
					700: "#0E7490",
				},
			},
		},
	},
	plugins: [],
} satisfies Config;
