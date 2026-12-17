// A product's cover. Without an uploaded image, the title becomes a booklet-style cover.
const TONES = ['ultramarine', 'marigold', 'forest', 'plum'];

export default function Cover({ product }) {
  if (product.cover) return <div className="cover"><img src={product.cover} alt="" /></div>;
  const tone = TONES[[...product.title].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length];
  return (
    <div className={`cover made ${tone}`} aria-hidden="true">
      <strong>{product.title}</strong>
      <span>{product.kind}</span>
    </div>
  );
}
