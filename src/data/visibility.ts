export interface SiteVisibilityConfig {
  hideTentang: boolean;
  hideBidang: boolean;
  hideProker: boolean;
  hideBerita: boolean;
  hideGaleri: boolean;
  hideMerch: boolean;
  hideSertifikat: boolean;
  hideAspirasi: boolean;
  hideKontak: boolean;
  hiddenMessage: string;
  updatedBy?: string;
  updatedAt?: string;
}

export const DEFAULT_SITE_VISIBILITY: SiteVisibilityConfig = {
  hideTentang: false,
  hideBidang: false,
  hideProker: false,
  hideBerita: false,
  hideGaleri: false,
  hideMerch: false,
  hideSertifikat: false,
  hideAspirasi: false,
  hideKontak: false,
  hiddenMessage:
    "Informasi ini sedang disembunyikan sementara oleh Pengurus HMSI USB YPKP Bandung selama masa kaderisasi berlangsung. Silakan cari tahu langsung melalui pengurus atau kegiatan resmi HMSI.",
};
