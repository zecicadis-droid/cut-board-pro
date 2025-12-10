import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Smartphone, Check, Share, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallPage() {
  const navigate = useNavigate();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Provjeri je li iOS
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(isIOSDevice);

    // Provjeri je li već instalirano
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Slušaj beforeinstallprompt event
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3 safe-top">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="rounded-xl"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="font-semibold text-foreground">Preuzmi Aplikaciju</h1>
        </div>
      </header>

      {/* Content */}
      <main className="px-4 py-8 max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-primary/10 rounded-3xl mx-auto mb-4 flex items-center justify-center">
            <Smartphone className="w-12 h-12 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-2">CutMaster</h2>
          <p className="text-muted-foreground">
            Profesionalna aplikacija za stolarski nesting
          </p>
        </div>

        {isInstalled ? (
          <div className="card-elevated p-6 text-center">
            <div className="w-16 h-16 bg-success/20 rounded-full mx-auto mb-4 flex items-center justify-center">
              <Check className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Aplikacija je instalirana!</h3>
            <p className="text-muted-foreground">
              CutMaster je već instaliran na vašem uređaju.
            </p>
          </div>
        ) : isIOS ? (
          <div className="space-y-4">
            <div className="card-elevated p-6">
              <h3 className="text-lg font-semibold mb-4">Kako instalirati na iPhone/iPad:</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="font-bold text-primary">1</span>
                  </div>
                  <div>
                    <p className="font-medium">Otvori Safari</p>
                    <p className="text-sm text-muted-foreground">
                      Aplikacija se može instalirati samo iz Safari preglednika
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="font-bold text-primary">2</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">Klikni na</p>
                    <Share className="w-5 h-5 text-primary" />
                    <p className="font-medium">(Share)</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="font-bold text-primary">3</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium">Odaberi</p>
                    <Plus className="w-5 h-5 text-primary" />
                    <p className="font-medium">"Add to Home Screen"</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : deferredPrompt ? (
          <div className="space-y-4">
            <Button
              onClick={handleInstall}
              className="w-full h-14 text-lg rounded-xl"
              size="lg"
            >
              <Download className="w-6 h-6 mr-2" />
              Instaliraj CutMaster
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Aplikacija će biti dodana na vaš početni ekran
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="card-elevated p-6">
              <h3 className="text-lg font-semibold mb-4">Kako instalirati na Android:</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="font-bold text-primary">1</span>
                  </div>
                  <div>
                    <p className="font-medium">Otvori Chrome meni</p>
                    <p className="text-sm text-muted-foreground">
                      Klikni na tri tačke u gornjem desnom uglu
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="font-bold text-primary">2</span>
                  </div>
                  <div>
                    <p className="font-medium">Odaberi "Install app" ili "Add to Home screen"</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="font-bold text-primary">3</span>
                  </div>
                  <div>
                    <p className="font-medium">Potvrdi instalaciju</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Prednosti */}
        <div className="mt-8">
          <h3 className="font-semibold mb-4">Prednosti instalirane aplikacije:</h3>
          <div className="space-y-3">
            {[
              'Radi bez interneta (offline)',
              'Brže učitavanje',
              'Puni ekran bez preglednika',
              'Ikona na početnom ekranu',
            ].map((benefit, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="w-6 h-6 bg-success/20 rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-success" />
                </div>
                <span>{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
