import { useNavigate } from "react-router-dom";
import { useGameCatalog } from "@/hooks/useGameCatalog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Use the existing VPS package editor rather than copying products into manual plans. */
export default function DigitalVpsAdminEntries() {
  const { digitalProducts, loading, error, reload } = useGameCatalog(true);
  const navigate = useNavigate();
  return <div className="space-y-3">
    {loading && <p className="text-xs text-muted-foreground">Loading VPS digital products…</p>}
    {error && <Button variant="outline" onClick={reload}>Retry VPS digital products</Button>}
    {digitalProducts.map((item) => <Card key={item.id}><CardContent className="flex items-center gap-3 p-3">
      {item.image_url && <img src={item.image_url} alt="" className="h-14 w-14 rounded-lg object-cover bg-muted" />}
      <div className="flex-1 min-w-0"><p className="text-sm font-semibold">{item.name}</p><p className="text-xs text-muted-foreground">Digital Products · VPS packages</p></div>
      <Button size="sm" variant="outline" onClick={() => navigate(`/admin/kgameshop?g=${encodeURIComponent(item.category_key)}`)}>Manage packages</Button>
    </CardContent></Card>)}
  </div>;
}