package juris.release

default allowed = false

allowed {
  input.appVersion
  input.gitSha
  input.buildId
  input.builtAt
  input.branch
  input.releaseChannel
  input.contractsSnapshot
  input.migrationLevel
  allowed_channel[input.releaseChannel]
}

allowed_channel["stable"]
allowed_channel["rc"]
allowed_channel["beta"]
allowed_channel["canary"]
