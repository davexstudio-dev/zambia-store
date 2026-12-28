/** Horloge injectable renvoyant l'horodatage courant en millisecondes (epoch UTC). */
export type Clock = () => number

export const systemClock: Clock = () => Date.now()
