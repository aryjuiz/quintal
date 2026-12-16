import { putPhotoRoute } from "app/api/v1/me/set-photo";
import { setProfilePhoto } from "models/profile-media";

/** Define ou tira (`null`) a foto de perfil de quem está logado. */
export const PUT = putPhotoRoute(setProfilePhoto);
