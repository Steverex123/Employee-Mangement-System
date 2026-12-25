
import { useEffect, useRef, useState } from 'react'

const CustomScrollbar = () => {
    const [thumbHeight, setThumbHeight] = useState(0)
    const [thumbTop, setThumbTop] = useState(0)
    const [isHovered, setIsHovered] = useState(false)
    const [isDragging, setIsDragging] = useState(false)

    const trackRef = useRef<HTMLDivElement>(null)
    const dragStartY = useRef(0)
    const dragStartTop = useRef(0)

    useEffect(() => {
        let frame = 0

        const updateScrollbar = () => {
            cancelAnimationFrame(frame)

            frame = requestAnimationFrame(() => {
                const scrollHeight = document.documentElement.scrollHeight
                const clientHeight = window.innerHeight

                if (scrollHeight <= clientHeight) {
                    setThumbHeight(0)
                    setThumbTop(0)
                    return
                }

                const height = Math.max(
                    35,
                    (clientHeight / scrollHeight) * clientHeight
                )

                const maxScroll = scrollHeight - clientHeight
                const maxThumbTop = clientHeight - height

                setThumbHeight(height)
                setThumbTop(
                    (window.scrollY / maxScroll) * maxThumbTop
                )
            })
        }

        const observer = new ResizeObserver(updateScrollbar)
        observer.observe(document.documentElement)

        if (document.body) {
            observer.observe(document.body)
        }

        window.addEventListener('scroll', updateScrollbar, { passive: true })
        window.addEventListener('resize', updateScrollbar)

        updateScrollbar()

        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
            window.removeEventListener('scroll', updateScrollbar)
            window.removeEventListener('resize', updateScrollbar)
        }
    }, [])

    const handlePointerDown = (
        event: React.PointerEvent<HTMLDivElement>
    ) => {
        event.preventDefault()

        dragStartY.current = event.clientY
        dragStartTop.current = thumbTop

        setIsDragging(true)
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (
        event: React.PointerEvent<HTMLDivElement>
    ) => {
        if (!isDragging || !trackRef.current) return

        const maxThumbTop = window.innerHeight - thumbHeight
        const maxScroll =
            document.documentElement.scrollHeight - window.innerHeight

        if (maxThumbTop <= 0 || maxScroll <= 0) return

        const movement = event.clientY - dragStartY.current

        const newTop = Math.max(
            0,
            Math.min(maxThumbTop, dragStartTop.current + movement)
        )

        window.scrollTo({
            top: (newTop / maxThumbTop) * maxScroll,
            behavior: 'instant',
        })
    }

    const handleTrackClick = (
        event: React.MouseEvent<HTMLDivElement>
    ) => {
        if (event.target !== event.currentTarget) return

        const rect = event.currentTarget.getBoundingClientRect()
        const maxThumbTop = rect.height - thumbHeight
        const maxScroll =
            document.documentElement.scrollHeight - window.innerHeight

        if (maxThumbTop <= 0 || maxScroll <= 0) return

        const newTop = Math.max(
            0,
            Math.min(maxThumbTop, event.clientY - rect.top - thumbHeight / 2)
        )

        window.scrollTo({
            top: (newTop / maxThumbTop) * maxScroll,
            behavior: 'smooth',
        })
    }

    return (
        <div
            ref={trackRef}
            onClick={handleTrackClick}
            className="fixed right-0 top-0 z-[9998] h-screen w-3"
        >
            {thumbHeight > 0 && (
                <div
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={() => setIsDragging(false)}
                    onPointerCancel={() => setIsDragging(false)}
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                    className={`absolute right-[3px] rounded-full transition-colors duration-200 ${
                        isHovered || isDragging
                            ? 'bg-[#BEF050]'
                            : 'bg-[#343A32]'
                    }`}
                    style={{
                        top: thumbTop,
                        height: thumbHeight,
                        width: isHovered || isDragging ? '7px' : '5px',
                        cursor: 'none',
                        touchAction: 'none',
                    }}
                />
            )}
        </div>
    )
}

export default CustomScrollbar
