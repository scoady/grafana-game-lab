"""Run with Unreal Editor's Python plugin. No map or actor is saved."""
import json
from pathlib import Path
import unreal

# Begin with a gently curving slalom. Values are lane numbers, not coordinates.
PATTERN = [0, -1, 0, 1, 1, 0, -1, -1, 0, 1, 0, -1]
DEST = Path(__file__).resolve().parents[1] / "assets" / "course.json"


def sample():
    return [unreal.Vector(1600 + 1800 * i, 400 * lane, 200)
            for i, lane in enumerate(PATTERN)]


def editor_points():
    """Read selected TargetPoint markers only. Ignore actor labels and paths."""
    editor = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    actors = editor.get_selected_level_actors()
    if not actors:
        return sample()
    if any(not isinstance(a, unreal.TargetPoint) for a in actors):
        raise ValueError("Select only Target Points or clear the selection for the sample.")
    return sorted([a.get_actor_location() for a in actors], key=lambda p: p.x)


# snippet:export
def export(points):
    rows = [[round(p.x), round(p.y), round(p.z)] for p in points]
    if not 4 <= len(rows) <= 32:
        raise ValueError("Use 4 to 32 gates.")
    last = 0
    for x, y, z in rows:
        if not 1200 <= x - last <= 3600 or y not in (-400, 0, 400) or z != 200:
            raise ValueError("Use 1200–3600 cm spacing, Y = -400/0/400 and Z = 200.")
        last = x
    text = json.dumps({"gatesCm": rows}, indent=2) + "\n"
    DEST.write_text(text, encoding="utf-8")
    assert json.loads(DEST.read_text(encoding="utf-8"))["gatesCm"] == rows
    unreal.log(f"Game Lab exported {len(rows)} gates")
# end:export


# A commandlet has no editor selection.
headless = "-run=pythonscript" in unreal.SystemLibrary.get_command_line().lower()
export(sample() if headless else editor_points())
