import { useState } from "react";
import {
    BookOpen,
    Video,
    FileText,
    Link as LinkIcon,
    Search,
    ExternalLink,
    Play,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useLearningMaterials } from "@/hooks/use-learning-materials";

const CandidateResources = () => {
    const [searchQuery, setSearchQuery] = useState("");
    const { materials, isLoading } = useLearningMaterials(true); // onlyActive = true

    const filteredMaterials = materials.filter(m =>
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.category?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
    );

    const getIcon = (type: string) => {
        switch (type) {
            case 'video': return Video;
            case 'document': return FileText;
            case 'link': return LinkIcon;
            default: return BookOpen;
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-foreground">Learning Resources</h2>
                <p className="text-muted-foreground mt-1">
                    Prep materials and sessions to help you ace your interviews
                </p>
            </div>

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                    placeholder="Search resources..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                />
            </div>

            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <Skeleton key={i} className="h-64 w-full rounded-xl" />
                    ))}
                </div>
            ) : filteredMaterials.length === 0 ? (
                <div className="text-center py-20 border-2 border-dashed rounded-2xl">
                    <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50 text-muted-foreground" />
                    <h3 className="text-lg font-medium">No resources found</h3>
                    <p className="text-muted-foreground">Try adjusting your search or check back later.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredMaterials.map((m) => {
                        const Icon = getIcon(m.content_type);
                        return (
                            <Card key={m.id} className="overflow-hidden hover:shadow-lg transition-shadow border-indigo/10 group">
                                <div className="aspect-video bg-indigo/5 flex items-center justify-center relative">
                                    {m.thumbnail_url ? (
                                        <img
                                            src={m.thumbnail_url}
                                            alt={m.title}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-16 h-16 rounded-full bg-indigo/10 flex items-center justify-center text-indigo group-hover:scale-110 transition-transform">
                                            <Icon className="w-8 h-8" />
                                        </div>
                                    )}
                                    {m.content_type === 'video' && (
                                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center text-indigo pl-1 shadow-large">
                                                <Play className="w-6 h-6 fill-current" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <CardHeader className="p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <Badge variant="secondary" className="bg-indigo/10 text-indigo hover:bg-indigo/20 border-none">
                                            {m.category || "General"}
                                        </Badge>
                                        <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground bg-secondary px-2 py-0.5 rounded">
                                            {m.content_type}
                                        </span>
                                    </div>
                                    <CardTitle className="text-lg group-hover:text-indigo transition-colors line-clamp-1">{m.title}</CardTitle>
                                    <CardDescription className="line-clamp-2 mt-1 min-h-[40px]">
                                        {m.description || "No description provided."}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="p-4 pt-0">
                                    <Button
                                        className="w-full bg-indigo hover:bg-indigo/90"
                                        asChild
                                    >
                                        <a href={m.content_url || "#"} target="_blank" rel="noopener noreferrer">
                                            {m.content_type === 'video' ? 'Watch Now' : m.content_type === 'link' ? 'Open Link' : 'Read More'}
                                            <ExternalLink className="w-4 h-4 ml-2" />
                                        </a>
                                    </Button>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default CandidateResources;
