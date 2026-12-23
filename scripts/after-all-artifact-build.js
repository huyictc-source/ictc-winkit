const path = require('path');
const fs = require('fs');
const { rcedit } = require('rcedit');

exports.default = async function afterAllArtifactBuild(buildResult) {
  const iconPath = path.resolve(__dirname, '..', 'build', 'icon.ico');
  if (!fs.existsSync(iconPath)) return;

  for (const artifactPath of buildResult.artifactPaths || []) {
    if (!artifactPath.toLowerCase().endsWith('.exe')) continue;
    // Skip NSIS installer here because NSIS already embeds installerIcon & embedding via rcedit can corrupt NSIS CRC check!
    if (path.basename(artifactPath).toLowerCase().includes('setup')) continue;
    try {
      console.log(`  • [ICTC afterArtifact] Embedding icon into portable ${path.basename(artifactPath)}`);
      await rcedit(artifactPath, { icon: iconPath });
    } catch (err) {
      console.warn(`  • [ICTC afterArtifact] Could not edit ${artifactPath}: ${err.message}`);
    }
  }
};
