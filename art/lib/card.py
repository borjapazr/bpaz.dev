"""With what this computer draws: a Mac, a card of somebody else, or only its processor."""

import bpy

KINDS = ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI")


def use_card(scene: bpy.types.Scene, kinds: tuple[str, ...] = KINDS) -> str:
    """Renders with the first kind of card that is here. Without any, the processor does it."""
    preferences = bpy.context.preferences.addons["cycles"].preferences
    for kind in kinds:
        try:
            preferences.compute_device_type = kind
        except TypeError:
            # This Blender has been made for a computer that cannot have it
            continue
        preferences.get_devices()
        if any(device.type == kind for device in preferences.devices):
            for device in preferences.devices:
                device.use = True
            scene.cycles.device = "GPU"
            return kind
    scene.cycles.device = "CPU"
    return "CPU"
