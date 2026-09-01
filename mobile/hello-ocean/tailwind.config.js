/** @type {import("tailwindcss").Config} */
module.exports = {
    content: [
        "./App.{js,jsx,ts,tsx}",
        "./src/**/*.{js,jsx,ts,tsx}",
    ],

    presets: [require("nativewind/preset")],

    theme: {
        extend: {
            colors: {
                primary: "#2F416D",
                teal: "#587C8D",
                sky: "#CBD9E6",
                cream: "#F5EFEB",
                white: "#FFFFFF",

                background: "#F8FAFC",
                text: "#172033",
                "text-secondary": "#64748B",
                border: "#E2E8F0",

                success: "#059669",
                danger: "#DC2626",
            },
        },
    },

    plugins: [],
};
