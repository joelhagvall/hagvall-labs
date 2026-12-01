// Fails when npm has published a maskera version other than the one in the
// SoftwareApplication JSON-LD, so the product page never shows an old one,
// and when the shipped model size in the maskera repo's release manifest
// differs from maskeraModelMb.
import { maskeraModelMb, maskeraVersion } from '../src/seo'

const response = await fetch('https://registry.npmjs.org/maskera/latest')
if (!response.ok) {
  console.error(`npm registry answered ${response.status} for maskera/latest`)
  process.exit(1)
}
const { version } = (await response.json()) as { version: string }
if (version !== maskeraVersion) {
  console.error(
    `maskeraVersion in src/seo.ts is ${maskeraVersion}, npm has ${version}: set maskeraVersion to '${version}'.`,
  )
  process.exit(1)
}
console.log(`maskeraVersion ${maskeraVersion} matches npm`)

const releaseUrl =
  'https://raw.githubusercontent.com/joelhagvall/maskera/main/docs/benchmark-release.json'
const releaseResponse = await fetch(releaseUrl)
if (!releaseResponse.ok) {
  console.error(`GitHub answered ${releaseResponse.status} for ${releaseUrl}`)
  process.exit(1)
}
const release = (await releaseResponse.json()) as {
  artifact: { model: string; bytes: number }
}
const shippedMb = Math.round(release.artifact.bytes / 1e6)
if (shippedMb !== maskeraModelMb) {
  console.error(
    `maskeraModelMb in src/seo.ts is ${maskeraModelMb}, ${release.artifact.model} is ${shippedMb} MB: set maskeraModelMb to ${shippedMb}.`,
  )
  process.exit(1)
}
console.log(`maskeraModelMb ${maskeraModelMb} matches ${release.artifact.model}`)
