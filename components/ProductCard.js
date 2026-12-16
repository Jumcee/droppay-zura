import Link from 'next/link';

export default function ProductCard({ product }) {
  return (
    <Link className="card product" href={`/product/${product.id}`}>
      {product.cover ? <img className="cover" src={product.cover} alt="" /> : <div className="cover" />}
      <h3>{product.title}</h3>
      <p className="muted">{product.description.slice(0, 90)}{product.description.length > 90 ? '…' : ''}</p>
      <p className="price">{product.price} {product.asset}</p>
    </Link>
  );
}
