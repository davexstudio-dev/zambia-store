/**
 * Port de stockage commun (adaptateur mémoire en test/démonstration).
 * Les sous-ports métier (couleurs, catalogue, commandes, SAV) seront branchés dans leurs tickets respectifs.
 */
export interface StoragePort {
  reset(): void
}
