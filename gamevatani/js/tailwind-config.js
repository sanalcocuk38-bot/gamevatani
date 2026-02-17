tailwind.config = {
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#6bc728', // Lime green from design
                    hover: '#5ab020',
                    light: '#82d942'
                },
                secondary: {
                    DEFAULT: '#ffffff',
                    muted: '#9ca3af'
                },
                background: {
                    dark: '#0b0c0f', // Very dark background
                    card: '#15171e', // Slightly lighter for cards
                    input: '#1a1d26'
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
                display: ['Space Grotesk', 'sans-serif']
            }
        }
    }
}
