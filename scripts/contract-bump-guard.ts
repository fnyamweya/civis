const bump = process.env["BUMP_LABEL"] ?? "";
const contractsChanged = process.env["CONTRACTS_CHANGED"] === "true";

if (contractsChanged && bump === "semver:patch") {
  console.error("Contracts changed but bump is patch. Use semver:minor or semver:major.");
  process.exit(1);
}

if (contractsChanged && bump === "semver:none") {
  console.error("Contracts changed but semver:none selected.");
  process.exit(1);
}
