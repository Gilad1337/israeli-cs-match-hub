import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ArrowLeft, Gamepad2 } from "lucide-react";
import { Link } from "react-router-dom";

const GAME_MODES = ["5v5 Competitive", "Wingman", "Surf", "Retake"] as const;
type GameMode = typeof GAME_MODES[number];

const DEFAULT_MAX_PLAYERS: Record<GameMode, number> = {
  "5v5 Competitive": 10,
  "Wingman": 4,
  "Surf": 16,
  "Retake": 10,
};

export default function CreateLobby() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [gameMode, setGameMode] = useState<GameMode>("5v5 Competitive");
  const [map, setMap] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      toast.error("Please log in to create a lobby");
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    setMaxPlayers(DEFAULT_MAX_PLAYERS[gameMode]);
  }, [gameMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error("Please log in to create a lobby");
      return;
    }

    if (!map.trim()) {
      toast.error("Please enter a map name");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from("lobbies")
      .insert({
        creator_id: user.id,
        game_mode: gameMode,
        map: map.trim(),
        max_players: maxPlayers,
        description: description.trim() || null,
        status: "waiting",
      })
      .select()
      .single();

    if (error) {
      toast.error("Failed to create lobby");
      setLoading(false);
      return;
    }

    // Auto-join the creator to the lobby
    await supabase.from("lobby_members").insert({
      lobby_id: data.id,
      user_id: user.id,
    });

    toast.success("Lobby created successfully!");
    navigate(`/lobbies/${data.id}`);
  };

  if (authLoading) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />

      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-xl mx-auto">
          {/* Back Button */}
          <Link to="/lobbies" className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Lobbies</span>
          </Link>

          <div className="glass-card rounded-2xl p-8 animate-slide-up">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-xl bg-primary/20 flex items-center justify-center">
                <Gamepad2 className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h1 className="font-gaming text-2xl font-bold text-foreground">
                  Create Lobby
                </h1>
                <p className="text-muted-foreground">
                  Set up your game and invite players
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="gameMode">Game Mode</Label>
                <Select
                  value={gameMode}
                  onValueChange={(value) => setGameMode(value as GameMode)}
                >
                  <SelectTrigger className="bg-muted border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {GAME_MODES.map((mode) => (
                      <SelectItem key={mode} value={mode}>
                        {mode}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="map">Map</Label>
                <Input
                  id="map"
                  type="text"
                  placeholder="e.g., de_dust2, de_mirage"
                  value={map}
                  onChange={(e) => setMap(e.target.value)}
                  className="bg-muted border-border focus:border-primary"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxPlayers">Max Players</Label>
                <Input
                  id="maxPlayers"
                  type="number"
                  min={2}
                  max={20}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(parseInt(e.target.value) || 2)}
                  className="bg-muted border-border focus:border-primary"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="Add any additional info about your lobby..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="bg-muted border-border focus:border-primary resize-none"
                  rows={3}
                />
              </div>

              <Button
                type="submit"
                variant="gaming"
                className="w-full"
                size="lg"
                disabled={loading}
              >
                {loading ? "Creating..." : "Create Lobby"}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
