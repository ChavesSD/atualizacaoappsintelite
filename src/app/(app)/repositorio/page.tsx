import { RepositorioApp } from "@/modules/repositorio/components/RepositorioApp";
import { ROOT_FOLDER_URL } from "@/modules/repositorio/config";

export default function RepositorioPage() {
  return (
    <div className="stack repo">
      <header className="hub-head">
        <h1>Repositório</h1>
        <p className="lead">Aplicativos, documentos, imagens, tutoriais, links e mensagens prontas do suporte.</p>
        <p className="muted small">
          Conteúdo sincronizado do{" "}
          <a href={ROOT_FOLDER_URL} target="_blank" rel="noopener noreferrer">
            Google Drive INTELITEHUB<span className="visually-hidden"> (abre em nova aba)</span>
          </a>
          .
        </p>
      </header>
      <RepositorioApp />
    </div>
  );
}
