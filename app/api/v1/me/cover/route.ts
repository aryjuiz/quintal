import { putPhotoRoute } from "app/api/v1/me/set-photo";
import { setCoverPhoto } from "models/profile-media";

/** Define ou tira (`null`) a capa de quem está logado. */
export const PUT = putPhotoRoute(setCoverPhoto);
