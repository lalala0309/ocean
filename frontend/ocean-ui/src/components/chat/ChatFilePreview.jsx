import { useLayoutEffect, useRef } from "react";

// FE16: URL được tạo theo vòng đời file, không cấp phát khi render.
export default function ChatFilePreview({ file, alt = "preview", ...props }) {
    const imageRef = useRef(null);
    useLayoutEffect(() => {
        const image = imageRef.current;
        if (!file || !image) return;
        const url = URL.createObjectURL(file);
        image.src = url;
        return () => {
            if (image.getAttribute("src") === url) image.removeAttribute("src");
            URL.revokeObjectURL(url);
        };
    }, [file]);
    return <img {...props} ref={imageRef} alt={alt} decoding="async" />;
}
