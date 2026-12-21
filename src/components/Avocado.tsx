export function AvocadoLogo({ className = "logo-img", alt = "" }: { className?: string; alt?: string }) {
  return <img className={className} src="/logo.jpg" alt={alt} width={640} height={640} />;
}

export function AvocadoCoin({ className = "coin" }: { className?: string }) {
  return <AvocadoLogo className={`logo-img ${className}`} />;
}

export function Guacha({ jumping }: { jumping: boolean }) {
  return <AvocadoLogo className={jumping ? "logo-img jump" : "logo-img"} alt="Logo avocado di Guach a Mole" />;
}
