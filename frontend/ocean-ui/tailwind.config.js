/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],

    theme: {
        extend: {
            colors: {

                navy: "#2F416D",
                teal: "#587C8D",
                sky: "#CBD9E6",
                beige: "#F5EFEB",

            },
        },
    },

    plugins: [],
}