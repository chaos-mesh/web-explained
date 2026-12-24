declare global {
  const __SITE_ORIGIN__: string
  namespace App {
    interface PageData {
      lab?: import('#lib/lab/catalog.js').Lab
    }
  }
}

export {}
