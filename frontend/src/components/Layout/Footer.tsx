// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { Facebook, Instagram, Linkedin } from "lucide-react";

const Footer = () => {
  return (
    <footer className="mt-12 py-24 bg-primary text-white bg-[url('https://carro.syc-chile.cl/wp-content/uploads/2020/08/imagen-footer.png')] bg-cover bg-center rounded-lg text-center">
      <div className="flex justify-center gap-4 mb-8">
        <a
          href="https://www.facebook.com/sycchileconsultoriaycapacitacion"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:opacity-80 transition-opacity"
        >
          {/* Cambiado de <img> a componente Lucide */}
          <Facebook className="w-8 h-8" />
        </a>
        <a
          href="https://www.instagram.com/sycchile/"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:opacity-80 transition-opacity"
        >
          {/* Cambiado de <img> a componente Lucide */}
          <Instagram className="w-8 h-8" />
        </a>
        <a
          href="https://www.linkedin.com/company/sycchile/"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:opacity-80 transition-opacity"
        >
          {/* Cambiado de <img> a componente Lucide */}
          <Linkedin className="w-8 h-8" />
        </a>
      </div>
      <p className="text-lg">
        Sistema Gestor{" "}
        <a href="/" className="text-accent font-bold hover:underline">
          SYC Chile
        </a>
      </p>
      <p className="text-sm mt-2 text-white/80">
        © 2025 Todos los derechos reservados
      </p>
    </footer>
  );
};

export default Footer;