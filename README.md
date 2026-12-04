# CutList Pro

Želim da razviješ kompletnu mobilnu aplikaciju za Android i iOS namijenjenu stolarima koji rade pločasti namještaj. Aplikacija treba biti optimizirana za brzo i jednostavno unošenje mjera za “krovnu listu” i druge pločaste elemente, uz automatsko generisanje cut-liste i pripremu za štampu.

Aplikacija se pravi za radionicu, mora biti praktična, brza, jednostavna i maksimalno jasna.

Upute za razvoj:

1. Tehnologije:

Koristi React Native (ili Flutter ako procijeniš da je bolje).

Uključi lokalnu bazu (SQLite ili Realm).

Uključi PDF generaciju (PDFKit ili native RN PDF library).

Validan, stabilan kod, čitka arhitektura.



2. Glavne funkcije aplikacije:

Forma “Novi projekt”.

Unos mjera za svaki komad: naziv, dužina, širina, debljina, količina.

Automatsko dodavanje kompenzacije za pilu (kerf).

Generisanje parts liste i cut-liste.

Jednostavan nesting (1–3 ploče).

Export u PDF format spreman za štampu.

Export u CSV.

Brzo dupliranje komada i uređivanje.

Offline rad (bez interneta).



3. UI zahtjevi:

Velike tipke, jasne forme, minimalizam.

“+ Dodaj komad” mora biti na glavnom ekranu projekta.

Lista projekata, mogućnost foldera i favorite.

PDF prikaz prije štampe.



4. Dodatne opcije (neka ih pripremi u kodu, ne moraju biti odmah završene):

AR mjerenje (ARCore/ARKit).

Foto-mjerenje (AI vision assist).

Export DXF/XML za CNC.

Printanje naljepnica za svaki komad (QR/ID).



5. Šta želim da AI isporuči odmah:

Strukturu projekta (arhitekturu).

Sve glavne ekrane (UI + navigacija).

Kompletan kod za unos mjera i generisanje liste.

Kod za spremanje podataka lokalno.

Kod za generisanje PDF-a.

Kod za jednostavan nesting (možeš koristiti algoritam “guillotine style”).

Kompletne komentare u kodu i tekstualno objašnjenje.



6. Ton i način objašnjavanja:

Objašnjavaj svaku datoteku i svaku funkciju jednostavno i jasno.

Ako postoji bolji način implementacije, slobodno predloži.

Tražim da aplikacija bude odmah upotrebljiva i stabilna.



7. Naziv aplikacije:

“CutMaster – Lista Rezova”

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://cut-board-pro.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/521d22e5-936d-48c5-93f4-6921d00e8540).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
