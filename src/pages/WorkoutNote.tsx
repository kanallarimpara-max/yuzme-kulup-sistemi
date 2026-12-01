/** Kaynak bağlantısı yalnız bilinen yayın adreslerinde açılır. Satın alınan antrenmanın metnindeki başka adresler düz yazı kalır. */
const LINK=/(https:\/\/(?:doi\.org|pmc\.ncbi\.nlm\.nih\.gov|pubmed\.ncbi\.nlm\.nih\.gov|creativecommons\.org|ojs\.ub\.uni-konstanz\.de)\/\S+)/;
export function WorkoutNote({text}:{text?:string}) {
  if(!text?.trim())return null;
  return <details className="workout-note"><summary>Açıklama ve kaynaklar</summary>
    <p>{text.split(LINK).map((part,i)=>i%2?<a key={i} href={part} target="_blank" rel="noreferrer">{part}</a>:part)}</p></details>;
}
