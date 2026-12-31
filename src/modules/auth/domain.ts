/** bcrypt ignore tout au-delà de 72 octets. */
export const PASSWORD_MIN_LENGTH = 12
export const PASSWORD_MAX_LENGTH = 72

/** Page qui reçoit le lien envoyé par e-mail. */
export const RESET_PASSWORD_PATH = "/admin/reinitialiser-mot-de-passe"

/** Repère posé sur la page de connexion au retour d'une réinitialisation réussie. */
export const PASSWORD_CHANGED_HASH = "#mot-de-passe-modifie"
