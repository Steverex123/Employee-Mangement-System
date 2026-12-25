
import { useEffect, useRef } from 'react'

const CustomCursor = () => {
    const cursorRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const isDesktop = window.matchMedia(
            '(hover: hover) and (pointer: fine)'
        ).matches

        if (!isDesktop) return

        let mouseX = -100
        let mouseY = -100
        let currentX = -100
        let currentY = -100
        let animationFrame: number

        const handleMouseMove = (e: MouseEvent) => {
            mouseX = e.clientX
            mouseY = e.clientY
            cursorRef.current?.style.setProperty('opacity', '1')
        }

        const handleMouseLeave = () => {
            cursorRef.current?.style.setProperty('opacity', '0')
        }

        const handleMouseEnter = () => {
            cursorRef.current?.style.setProperty('opacity', '1')
        }

        const animate = () => {
            // Lower value = smoother, slower movement
            currentX += (mouseX - currentX) * 0.20
            currentY += (mouseY - currentY) * 0.20

            if (cursorRef.current) {
                cursorRef.current.style.transform =
                    `translate3d(${currentX - 1}px, ${currentY - 1}px, 0)`
            }

            animationFrame = requestAnimationFrame(animate)
        }

        window.addEventListener('mousemove', handleMouseMove)
        document.addEventListener('mouseleave', handleMouseLeave)
        document.addEventListener('mouseenter', handleMouseEnter)

        animationFrame = requestAnimationFrame(animate)

        return () => {
            cancelAnimationFrame(animationFrame)
            window.removeEventListener('mousemove', handleMouseMove)
            document.removeEventListener('mouseleave', handleMouseLeave)
            document.removeEventListener('mouseenter', handleMouseEnter)
        }
    }, [])

    return (
        <div
            ref={cursorRef}
            className="pointer-events-none fixed left-0 top-0 z-[9999] opacity-0"
        >
            <svg
                width="25"
                height="25"
                viewBox="0 0 28 34"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                <path
                    d="M3 2L3 27L9.5 20.5L15 31L19.5 28.5L14 18L23 17L3 2Z"
                    fill="black"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinejoin="round"
                />
            </svg>
        </div>
    )
}

export default CustomCursor
