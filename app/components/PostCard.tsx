import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Share,
  Alert,
} from 'react-native';
import { Post } from '../types';
import { supabase } from '../config/supabase';
import { useAuth } from '../contexts/AuthContext';
import CommentModal from './CommentModal';

interface PostCardProps {
  post: Post;
  onLikeUpdate: (postId: string, isLiked: boolean, likesCount: number) => void;
}

export default function PostCard({ post, onLikeUpdate }: PostCardProps) {
  const { user } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInDays < 7) return `${diffInDays}d ago`;
    return date.toLocaleDateString();
  };

  const handleLike = async () => {
    if (isLiking) return;
    setIsLiking(true);

    try {
      if (post.isLiked) {
        // Unlike
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', user?.id);

        if (error) throw error;
        onLikeUpdate(post.id, false, (post.likesCount || 1) - 1);
      } else {
        // Like
        const { error } = await supabase
          .from('likes')
          .insert([{ post_id: post.id, user_id: user?.id }]);

        if (error) throw error;
        onLikeUpdate(post.id, true, (post.likesCount || 0) + 1);
      }
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out this post by ${post.profiles?.full_name}: ${post.content}`,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  return (
    <View className="bg-white m-4 rounded-2xl shadow-sm">
      {/* Header */}
      <View className="flex-row items-center p-4">
        <View className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary items-center justify-center mr-3">
          <Text className="text-white text-lg font-bold">
            {post.profiles?.full_name?.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="text-gray-800 font-bold text-base">
            {post.profiles?.full_name}
          </Text>
          <Text className="text-gray-500 text-sm">
            @{post.profiles?.username} • {formatDate(post.created_at)}
          </Text>
        </View>
      </View>

      {/* Content */}
      {post.content && (
        <Text className="px-4 pb-3 text-gray-800 text-base">{post.content}</Text>
      )}

      {/* Image */}
      {post.image_url && (
        <Image
          source={{ uri: post.image_url }}
          className="w-full h-80"
          resizeMode="cover"
        />
      )}

      {/* Actions */}
      <View className="flex-row items-center justify-around p-4 border-t border-gray-100">
        <TouchableOpacity
          className="flex-row items-center"
          onPress={handleLike}
          disabled={isLiking}
        >
          <Text className="text-2xl mr-1">{post.isLiked ? '❤️' : '🤍'}</Text>
          <Text className={`font-semibold ${post.isLiked ? 'text-red-500' : 'text-gray-600'}`}>
            {post.likesCount || 0}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="flex-row items-center"
          onPress={() => setShowComments(true)}
        >
          <Text className="text-2xl mr-1">💬</Text>
          <Text className="text-gray-600 font-semibold">{post.commentsCount || 0}</Text>
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center" onPress={handleShare}>
          <Text className="text-2xl mr-1">🔗</Text>
          <Text className="text-gray-600 font-semibold">Share</Text>
        </TouchableOpacity>
      </View>

      {/* Comment Modal */}
      <CommentModal
        visible={showComments}
        post={post}
        onClose={() => setShowComments(false)}
      />
    </View>
  );
}