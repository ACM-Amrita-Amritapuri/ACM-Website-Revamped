import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";

export default function PhotoStackGallery({ photos, label = "Chapter gallery" }) {
  const [order, setOrder] = useState(() => photos.map((_, index) => index));
  const activeIndex = order[0];
  const activePhoto = photos[activeIndex];

  const movePhoto = (direction) => {
    setOrder((current) => direction > 0
      ? [...current.slice(1), current[0]]
      : [current[current.length - 1], ...current.slice(0, -1)]);
  };

  const handleDragEnd = (_, info) => {
    if (info.offset.x > 90 || info.velocity.x > 500) movePhoto(1);
    else if (info.offset.x < -90 || info.velocity.x < -500) movePhoto(1);
  };

  return (
    <div className="photo-stack-gallery">
      <div className="photo-stack-stage" aria-label={`${label}: ${activePhoto.alt}`}>
        {order.slice(0, 3).reverse().map((photoIndex, visualIndex) => {
          const photo = photos[photoIndex];
          const isTop = photoIndex === activeIndex;
          const depth = 2 - visualIndex;
          return (
            <motion.div
              className={`photo-stack-card${isTop ? " is-active" : ""}`}
              key={photo.src}
              style={{ zIndex: visualIndex + 1 }}
              initial={{ opacity: 0, scale: 0.94, y: 18, rotate: 0 }}
              animate={{ opacity: 1, scale: 1 - depth * 0.035, y: depth * 11, rotate: depth * 2.2 }}
              exit={{ opacity: 0, x: 360, rotate: 12, transition: { duration: 0.22 } }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              drag={isTop ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.78}
              onDragEnd={isTop ? handleDragEnd : undefined}
              whileDrag={isTop ? { rotate: 4, cursor: "grabbing" } : undefined}
              aria-hidden={!isTop}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(max-width: 700px) 86vw, 520px"
                draggable={false}
              />
              {isTop && <div className="photo-stack-caption">{photo.caption}</div>}
            </motion.div>
          );
        })}
      </div>
      <p className="photo-stack-instruction">Drag a photo to browse</p>
      <div className="photo-stack-controls" aria-label="Gallery controls">
        <button type="button" onClick={() => movePhoto(-1)} aria-label="Previous photo"><FiArrowLeft /></button>
        <span aria-live="polite">{String(activeIndex + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}</span>
        <button type="button" onClick={() => movePhoto(1)} aria-label="Next photo"><FiArrowRight /></button>
      </div>
    </div>
  );
}
