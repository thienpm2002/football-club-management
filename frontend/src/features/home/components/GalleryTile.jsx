// Ô ảnh có overlay + nội dung ở đáy. Dùng lại được ở MediaPage.
export default function GalleryTile({
  image,
  alt,
  className = "",
  contentClassName = "p-3",
  overlayClassName = "from-on-background/85",
  children,
}) {
  return (
    <div className={`group relative overflow-hidden rounded-md bg-surface-container shadow-sm ${className}`}>
      <img
        src={image}
        alt={alt}
        loading="lazy"
        className="size-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
      />
      <div className={`absolute inset-0 bg-linear-to-t via-transparent to-transparent ${overlayClassName}`} />
      <div className={`absolute inset-x-0 bottom-0 text-surface-bright ${contentClassName}`}>{children}</div>
    </div>
  );
}