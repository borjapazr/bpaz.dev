export interface PointOnMap {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** A way of looking: the point in the centre, how far, and from where. Angles in radians. */
export interface CameraView extends PointOnMap {
  readonly distance: number;
  /** 0 looks from the south. Grows to the east. */
  readonly azimuth: number;
  /** 0 is at ground level, π/2 straight from above. */
  readonly elevation: number;
}

export interface Views {
  readonly wide: CameraView;
  /** Upright phones, where the card covers the lower half. */
  readonly tall: CameraView;
}
