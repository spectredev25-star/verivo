# Build 1.1 Acceptance Checklist

- [ ] Homepage products are loaded from the latest eligible database records.
- [ ] Public discovery excludes inactive products and inactive stores through both query predicates and RLS.
- [ ] Out-of-stock active products remain visible with an unavailable label.
- [ ] Fabricated vendor, order, and satisfaction statistics are absent.
- [ ] Product details use current database name, description, price, currency, and stock.
- [ ] Missing or unavailable images render the Verivo placeholder.
- [ ] Empty catalogue, loading, and error states are present.
- [ ] Product image uploads require a verified server-side vendor role and active store ownership.
- [ ] Product image object paths are generated on the server and cannot be selected by the client.
- [ ] Product image file size, declared MIME, and actual file signature are validated server-side.
- [ ] Product images remain in a private bucket and are served with short-lived signed URLs.
- [ ] The existing private vendor verification document bucket and policies remain unchanged.
- [ ] Database regression tests cover own-product upload, cross-vendor upload denial, eligible public image reads, and private bucket configuration.
- [ ] CI passes lint, typecheck, unit tests, and production build.
- [ ] The migration is applied to production only after PR review and merge.
